import { getHealth, type Health, type ServiceHealth } from "../lib/api";
import { byId, h } from "../lib/dom";
import { formatTime } from "../lib/format";

type State = "checking" | "ok" | "degraded" | "down";

const LABELS: Record<State, string> = {
	checking: "Checking status…",
	ok: "All systems operational",
	degraded: "Degraded service",
	down: "Service unreachable",
};

/**
 * Top-bar status indicator driven by GET /health.
 * Checked once per page load (no polling); selecting the indicator re-checks on demand.
 */
export function initHealth(): void {
	const root = byId("status");
	const button = byId<HTMLButtonElement>("status-btn");
	const label = byId("status-label");
	const details = byId("status-details");
	const checked = byId("status-checked");
	let inFlight = false;

	const serviceRow = (name: string, service: ServiceHealth | null) => {
		const state = service === null ? "unknown" : service.ok ? "ok" : "down";
		const text = service === null ? "Unknown" : service.ok ? "Operational" : "Unavailable";
		return h(
			"div",
			{ class: "status__row" },
			h("dt", null, name),
			h(
				"dd",
				null,
				h("span", { class: `status__pill status__pill--${state}` }, text),
				service && !service.ok && service.error ? h("span", { class: "status__error" }, service.error) : null,
			),
		);
	};

	const show = (state: State, health: Health | null) => {
		root.dataset.state = state;
		label.textContent = LABELS[state];
		details.replaceChildren(
			serviceRow("Reports storage (D1)", health?.d1 ?? null),
			serviceRow("NXT database", health?.nxt ?? null),
		);
		checked.textContent = state === "checking" ? "" : `Last checked ${formatTime(new Date())} · Select to re-check`;
	};

	const check = async () => {
		if (inFlight) return;
		inFlight = true;
		try {
			const health = await getHealth();
			const healthy = health.status === "ok" && health.d1?.ok !== false && health.nxt?.ok !== false;
			show(healthy ? "ok" : "degraded", health);
		} catch {
			show("down", null);
		} finally {
			inFlight = false;
		}
	};

	button.addEventListener("click", () => {
		root.removeAttribute("data-dismissed");
		void check();
	});
	// Escape dismisses the tooltip without moving focus.
	root.addEventListener("keydown", (event) => {
		if (event.key === "Escape") root.setAttribute("data-dismissed", "");
	});
	root.addEventListener("mouseleave", () => root.removeAttribute("data-dismissed"));
	button.addEventListener("blur", () => root.removeAttribute("data-dismissed"));

	show("checking", null);
	void check();
}
