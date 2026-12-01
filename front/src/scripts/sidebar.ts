import { isAvailable, type ReportDefinition } from "../lib/api";
import { byId, focusElement, h, icon } from "../lib/dom";

type Filter = "all" | "available" | "unavailable";
const FILTER_KEY = "reports.catalogFilter";

export interface SidebarController {
	setReports(reports: ReportDefinition[]): void;
	setError(message: string, retry: () => void): void;
	setLoading(): void;
	/** Marks the current route: a report id, "history", "retrieve" or null. */
	setActive(key: string | null): void;
	/** First report in display order, preferring available ones. */
	firstReport(): ReportDefinition | undefined;
}

function readFilter(): Filter {
	try {
		const value = localStorage.getItem(FILTER_KEY);
		if (value === "available" || value === "unavailable") return value;
	} catch {
		// Storage unavailable: use the default.
	}
	return "all";
}

export function initSidebar(): SidebarController {
	const sidebar = byId("sidebar");
	const list = byId("catalog");
	const search = byId<HTMLInputElement>("catalog-search");
	const count = byId("catalog-count");
	const live = byId("catalog-live");
	const toggle = byId<HTMLButtonElement>("nav-toggle");
	const backdrop = byId("backdrop");
	const filterButtons = Array.from(sidebar.querySelectorAll<HTMLButtonElement>("[data-filter]"));
	const toolLinks = Array.from(sidebar.querySelectorAll<HTMLAnchorElement>("[data-nav]"));

	let reports: ReportDefinition[] = [];
	let filter: Filter = readFilter();
	let active: string | null = null;
	const collapsed = new Set<string>();

	/** Categories keep API order; within each, available reports come first. */
	const grouped = (items: ReportDefinition[]) => {
		const groups = new Map<string, ReportDefinition[]>();
		for (const r of items) {
			if (!groups.has(r.category)) groups.set(r.category, []);
			groups.get(r.category)!.push(r);
		}
		for (const group of groups.values()) {
			group.sort((a, b) => Number(isAvailable(b)) - Number(isAvailable(a)));
		}
		return groups;
	};

	const matches = (r: ReportDefinition, terms: string[]) => {
		if (filter === "available" && !isAvailable(r)) return false;
		if (filter === "unavailable" && isAvailable(r)) return false;
		if (terms.length === 0) return true;
		const haystack = [r.title, r.legacyName, r.category, r.description, r.id, r.unavailableReason]
			.filter(Boolean)
			.join(" ")
			.toLowerCase();
		return terms.every((t) => haystack.includes(t));
	};

	const item = (r: ReportDefinition) => {
		const available = isAvailable(r);
		return h(
			"li",
			null,
			h(
				"a",
				{
					class: `cat-item${available ? "" : " is-unavailable"}`,
					href: `#/reports/${encodeURIComponent(r.id)}`,
					"aria-current": r.id === active ? "page" : null,
					title: r.legacyName && r.legacyName !== r.title ? `CCS Workstation: ${r.legacyName}` : null,
				},
				h("span", { class: "cat-item__title" }, r.title),
				available
					? null
					: h(
							"span",
							{ class: "cat-item__meta" },
							h("span", { class: "badge badge--muted badge--xs" }, "Not available"),
							r.unavailableReason ? h("span", { class: "cat-item__reason" }, r.unavailableReason) : null,
						),
			),
		);
	};

	const render = () => {
		const query = search.value.trim().toLowerCase();
		const terms = query.split(/\s+/).filter(Boolean);
		const visible = reports.filter((r) => matches(r, terms));
		const total = reports.length;
		const availableCount = reports.filter(isAvailable).length;

		count.textContent = total ? `${availableCount} of ${total} available` : "";
		for (const button of filterButtons) {
			button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
		}

		if (visible.length === 0) {
			const reset = h("button", { type: "button", class: "btn btn--secondary btn--sm" }, "Clear search and filter");
			reset.addEventListener("click", () => {
				search.value = "";
				filter = "all";
				render();
				focusElement(search);
			});
			list.replaceChildren(
				h(
					"div",
					{ class: "catalog__empty" },
					h("p", null, query ? `No reports match “${search.value.trim()}”.` : "No reports in this view."),
					total ? reset : null,
				),
			);
		} else {
			const sections: HTMLElement[] = [];
			for (const [category, group] of grouped(visible)) {
				// Searching always shows matches, even inside collapsed categories.
				const open = terms.length > 0 || !collapsed.has(category);
				const header = h(
					"button",
					{ type: "button", class: "cat-group__toggle", "aria-expanded": String(open) },
					icon("chevron", 14),
					h("span", { class: "cat-group__name" }, category),
					h("span", { class: "cat-group__count", "aria-label": `${group.length} reports` }, group.length),
				);
				header.addEventListener("click", () => {
					if (collapsed.has(category)) collapsed.delete(category);
					else collapsed.add(category);
					render();
					focusElement(list.querySelector<HTMLElement>(`[data-category="${CSS.escape(category)}"] .cat-group__toggle`));
				});
				sections.push(
					h(
						"section",
						{ class: "cat-group", "data-category": category },
						h("h3", { class: "cat-group__head" }, header),
						open ? h("ul", { class: "cat-group__list" }, ...group.map(item)) : null,
					),
				);
			}
			list.replaceChildren(...sections);
		}

		live.textContent = total ? `${visible.length} of ${total} reports shown` : "";
	};

	search.addEventListener("input", render);
	search.addEventListener("keydown", (event) => {
		if (event.key === "Escape" && search.value) {
			event.stopPropagation();
			search.value = "";
			render();
		}
	});
	for (const button of filterButtons) {
		button.addEventListener("click", () => {
			filter = (button.dataset.filter as Filter) ?? "all";
			try {
				localStorage.setItem(FILTER_KEY, filter);
			} catch {
				// Preference simply isn't remembered.
			}
			render();
		});
	}

	// "/" jumps to the catalog search from anywhere outside a text field.
	document.addEventListener("keydown", (event) => {
		if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target as HTMLElement | null;
		if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
		event.preventDefault();
		setDrawer(true);
		focusElement(search);
		search.select();
	});

	// Narrow screens: the sidebar becomes a drawer.
	const setDrawer = (open: boolean) => {
		sidebar.classList.toggle("is-open", open);
		// The page behind the drawer must not scroll while it is open.
		document.documentElement.classList.toggle("nav-open", open);
		backdrop.hidden = !open;
		toggle.setAttribute("aria-expanded", String(open));
		toggle.setAttribute("aria-label", open ? "Close report navigation" : "Open report navigation");
	};
	toggle.addEventListener("click", () => setDrawer(!sidebar.classList.contains("is-open")));
	backdrop.addEventListener("click", () => setDrawer(false));
	sidebar.addEventListener("click", (event) => {
		if ((event.target as HTMLElement).closest("a[href]")) setDrawer(false);
	});
	document.addEventListener("keydown", (event) => {
		if (event.key === "Escape" && sidebar.classList.contains("is-open")) {
			setDrawer(false);
			focusElement(toggle);
		}
	});

	return {
		setReports(next) {
			reports = next;
			render();
		},
		setLoading() {
			count.textContent = "";
			list.replaceChildren(
				h(
					"div",
					{ class: "catalog__skeleton", "aria-hidden": "true" },
					...[55, 80, 68, 74, 50, 82, 63].map((w) => h("span", { class: "skeleton", style: `width:${w}%` })),
				),
			);
			live.textContent = "Loading report catalog";
		},
		setError(message, retry) {
			count.textContent = "";
			live.textContent = "";
			list.replaceChildren(
				h(
					"div",
					{ class: "catalog__empty", role: "alert" },
					h("p", null, h("strong", null, "The report catalog could not be loaded. "), message),
					h("button", { type: "button", class: "btn btn--secondary btn--sm", onclick: retry }, "Try again"),
				),
			);
		},
		setActive(key) {
			active = key;
			for (const link of toolLinks) {
				if (link.dataset.nav === key) link.setAttribute("aria-current", "page");
				else link.removeAttribute("aria-current");
			}
			const current = reports.find((r) => r.id === key);
			if (current) collapsed.delete(current.category);
			if (reports.length) render();
		},
		firstReport() {
			const ordered = [...grouped(reports).values()].flat();
			return ordered.find(isAvailable) ?? ordered[0];
		},
	};
}
