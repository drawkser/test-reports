import { ApiError, getReports, type ReportDefinition } from "../lib/api";
import { byId, h, icon } from "../lib/dom";
import { initHealth } from "./health";
import { initHistory } from "./history";
import { createReportView } from "./report-view";
import { initRetrieve } from "./retrieve";
import { initSidebar } from "./sidebar";

type Route =
	| { name: "home" }
	| { name: "report"; id: string }
	| { name: "retrieve"; fileId?: string }
	| { name: "recent" };

const APP_NAME = "Reports Center";

function parseRoute(): Route {
	const parts = location.hash
		.replace(/^#\/?/, "")
		.split("/")
		.filter(Boolean)
		.map((p) => {
			try {
				return decodeURIComponent(p);
			} catch {
				return p;
			}
		});
	if (parts[0] === "reports" && parts[1]) return { name: "report", id: parts[1] };
	if (parts[0] === "retrieve") return { name: "retrieve", fileId: parts[1] };
	if (parts[0] === "recent") return { name: "recent" };
	return { name: "home" };
}

function start(): void {
	const main = byId("main");
	const reportSection = byId("view-report");
	const retrieveSection = byId("view-retrieve");
	const historySection = byId("view-history");

	let catalog: ReportDefinition[] | null = null;
	let catalogError: string | null = null;
	const definitions = new Map<string, ReportDefinition>();
	// Views are built once per report and kept, so entered values, results and
	// in-flight generations survive switching between reports.
	const views = new Map<string, HTMLElement>();

	const getDefinition = (id: string) => definitions.get(id);
	const sidebar = initSidebar();
	const history = initHistory(getDefinition);
	const retrieve = initRetrieve(getDefinition);
	initHealth();

	const placeholder = (kind: "loading" | "error" | "missing", detail = "") => {
		if (kind === "loading") {
			return h(
				"div",
				{ class: "report-view", "aria-hidden": "true" },
				h("div", { class: "page-head" }, h("span", { class: "skeleton skeleton--eyebrow" }), h("span", { class: "skeleton skeleton--title" }), h("span", { class: "skeleton skeleton--line" })),
				h("div", { class: "card card--skeleton" }, h("span", { class: "skeleton skeleton--line" }), h("span", { class: "skeleton skeleton--block" })),
			);
		}
		const isError = kind === "error";
		return h(
			"div",
			{ class: "card empty empty--error", role: "alert" },
			h("span", { class: "empty__icon" }, icon("alert", 22)),
			h("h1", { class: "empty__title" }, isError ? "The report catalog could not be loaded" : "Report not found"),
			h("p", { class: "empty__text" }, isError ? detail : "This report is not in the catalog. Choose a report from the list."),
			isError ? h("button", { type: "button", class: "btn btn--primary", onclick: () => void loadCatalog() }, "Try again") : null,
		);
	};

	const render = (moveFocus: boolean) => {
		const route = parseRoute();

		if (route.name === "home" && catalog) {
			const first = sidebar.firstReport();
			location.replace(first ? `#/reports/${encodeURIComponent(first.id)}` : "#/recent");
			return;
		}

		reportSection.hidden = route.name === "retrieve" || route.name === "recent";
		retrieveSection.hidden = route.name !== "retrieve";
		historySection.hidden = route.name === "retrieve";
		let title = APP_NAME;

		if (route.name === "retrieve") {
			sidebar.setActive("retrieve");
			title = `Retrieve a report · ${APP_NAME}`;
			if (route.fileId) retrieve.lookup(route.fileId);
		} else if (route.name === "recent") {
			sidebar.setActive("recent");
			title = `Recent reports · ${APP_NAME}`;
		} else if (!catalog) {
			sidebar.setActive(null);
			reportSection.replaceChildren(catalogError ? placeholder("error", catalogError) : placeholder("loading"));
			reportSection.setAttribute("aria-busy", String(!catalogError));
		} else if (route.name === "report") {
			reportSection.removeAttribute("aria-busy");
			const def = definitions.get(route.id);
			sidebar.setActive(def ? def.id : null);
			if (!def) {
				reportSection.replaceChildren(placeholder("missing"));
			} else {
				let view = views.get(def.id);
				if (!view) {
					view = createReportView(def, { onGenerated: (report) => void history.refresh(report.file_id) });
					views.set(def.id, view);
				}
				if (reportSection.firstChild !== view) reportSection.replaceChildren(view);
				title = `${def.title} · ${APP_NAME}`;
			}
		}

		document.title = title;
		if (moveFocus) {
			main.scrollTop = 0;
			if (route.name === "retrieve" && !route.fileId) retrieve.focus();
			else main.focus({ preventScroll: true });
		}
	};

	async function loadCatalog(): Promise<void> {
		catalog = null;
		catalogError = null;
		sidebar.setLoading();
		render(false);
		try {
			const reports = await getReports();
			catalog = reports;
			definitions.clear();
			for (const r of reports) definitions.set(r.id, r);
			sidebar.setReports(reports);
			history.rerender();
		} catch (err) {
			catalogError = err instanceof ApiError ? err.message : "An unexpected error occurred.";
			sidebar.setError(catalogError, () => void loadCatalog());
		}
		render(false);
	}

	window.addEventListener("hashchange", () => render(true));
	void loadCatalog();
	void history.refresh();
}

start();
