import { ApiError, login, logout, type User } from "../lib/api";
import { byId, focusElement, icon } from "../lib/dom";

export interface SignInController {
	/** Shows the full-screen sign-in page, optionally with a notice (e.g. session expired) or an error. */
	show(options?: { notice?: string; error?: string }): void;
	hide(): void;
}

export function initSignIn(onSignedIn: (user: User) => void): SignInController {
	const root = byId("signin");
	const form = byId<HTMLFormElement>("signin-form");
	const username = byId<HTMLInputElement>("signin-username");
	const password = byId<HTMLInputElement>("signin-password");
	const toggle = byId<HTMLButtonElement>("signin-toggle");
	const submit = byId<HTMLButtonElement>("signin-submit");
	const submitLabel = byId("signin-submit-label");
	const errorBox = byId("signin-error");
	const noticeBox = byId("signin-notice");
	let busy = false;

	const setMessage = (box: HTMLElement, text: string, iconName: string) => {
		box.hidden = !text;
		if (text) box.replaceChildren(icon(iconName, 18), document.createTextNode(text));
		else box.replaceChildren();
	};

	const setBusy = (next: boolean) => {
		busy = next;
		submit.classList.toggle("is-loading", next);
		submit.setAttribute("aria-disabled", String(next));
		submitLabel.textContent = next ? "Signing in…" : "Sign in";
		username.readOnly = next;
		password.readOnly = next;
	};

	toggle.addEventListener("click", () => {
		const reveal = password.type === "password";
		password.type = reveal ? "text" : "password";
		toggle.setAttribute("aria-pressed", String(reveal));
		toggle.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
	});

	form.addEventListener("submit", async (event) => {
		event.preventDefault();
		if (busy) return;
		const name = username.value.trim();
		if (!name || !password.value) {
			setMessage(errorBox, "Enter your username and password.", "alert");
			focusElement(name ? password : username);
			return;
		}

		setMessage(errorBox, "", "alert");
		setMessage(noticeBox, "", "info");
		setBusy(true);
		try {
			const user = await login(name, password.value);
			password.value = "";
			onSignedIn(user);
		} catch (err) {
			const message = err instanceof ApiError ? err.message : "Sign-in failed. Please try again.";
			setMessage(errorBox, message, "alert");
			if (err instanceof ApiError && err.status === 401) {
				password.value = "";
				focusElement(password);
			}
		} finally {
			setBusy(false);
		}
	});

	return {
		show(options = {}) {
			setMessage(noticeBox, options.notice ?? "", "info");
			setMessage(errorBox, options.error ?? "", "alert");
			password.value = "";
			root.hidden = false;
			document.title = "Sign in · Reports Center";
			window.scrollTo(0, 0);
			focusElement(username.value ? password : username);
		},
		hide() {
			root.hidden = true;
		},
	};
}

/** Top-bar account menu: shows who is signed in and signs out. */
export function initUserMenu(user: User, onSignedOut: () => void): void {
	const root = byId("usermenu");
	const button = byId<HTMLButtonElement>("user-btn");
	const popup = byId("user-pop");
	const signOut = byId<HTMLButtonElement>("signout-btn");

	const displayName = user.name?.trim() || user.username;
	const initials = displayName
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((part) => part[0]!.toUpperCase())
		.join("");
	byId("user-initials").textContent = initials || "?";
	byId("user-name").textContent = displayName;
	byId("user-fullname").textContent = displayName;
	byId("user-username").textContent = user.username;
	button.setAttribute("aria-label", `Account: ${displayName}`);
	root.hidden = false;

	const setOpen = (open: boolean) => {
		popup.hidden = !open;
		button.setAttribute("aria-expanded", String(open));
	};
	button.addEventListener("click", () => setOpen(popup.hidden));
	document.addEventListener("click", (event) => {
		if (!popup.hidden && !root.contains(event.target as Node)) setOpen(false);
	});
	root.addEventListener("keydown", (event) => {
		if (event.key === "Escape" && !popup.hidden) {
			setOpen(false);
			focusElement(button);
		}
	});
	root.addEventListener("focusout", (event) => {
		if (!root.contains(event.relatedTarget as Node | null)) setOpen(false);
	});

	signOut.addEventListener("click", async () => {
		if (signOut.getAttribute("aria-disabled") === "true") return;
		signOut.classList.add("is-loading");
		signOut.setAttribute("aria-disabled", "true");
		try {
			await logout();
		} catch {
			// Even if the request fails, leave the signed-in view; the session check decides on reload.
		}
		onSignedOut();
	});
}
