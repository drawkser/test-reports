import { ApiError, getReports, getSession, isAvailable, onUnauthorized, type ReportDefinition, type User } from "../lib/api";
import type { GuideContext } from "./build-guide";
import { byId, focusElement, h, icon } from "../lib/dom";
import { initSignIn, initUserMenu } from "./auth";
import { initHealth } from "./health";
import { initHistory } from "./history";
import { createReportView } from "./report-view";
import { initRetrieve } from "./retrieve";
import { createRoadmap, type Roadmap } from "./roadmap";
import { initSidebar } from "./sidebar";

type Route =
	| { name: "home" }
	| { name: "report"; id: string }
	| { name: "retrieve"; fileId?: string }
	| { name: "roadmap"; gapId?: string }
	| { name: "history" };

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
	if (parts[0] === "roadmap") return { name: "roadmap", gapId: parts[1] };
	// "#/recent" is the former name of the all-reports history.
	if (parts[0] === "history" || parts[0] === "recent") return { name: "history" };
	return { name: "home" };
}

/** The signed-in application. Runs once per page load, after the session is confirmed. */
function startApp(user: User): void {
	const main = byId("main");
	const reportSection = byId("view-report");
	const retrieveSection = byId("view-retrieve");
	const historySection = byId("view-history");

	let catalog: ReportDefinition[] | null = null;
	let catalogError: string | null = null;
	const definitions = new Map<string, ReportDefinition>();
	const guide: GuideContext = { gaps: new Map(), reports: definitions };
	let roadmap: Roadmap | null = null;
	// Views are built once per report and kept, so entered values, results and
	// in-flight generations survive switching between reports.
	const views = new Map<string, HTMLElement>();

	const getDefinition = (id: string) => definitions.get(id);
	const sidebar = initSidebar();
	const history = initHistory(getDefinition);
	const retrieve = initRetrieve(getDefinition);
	initHealth();
	// Reloading after sign-out drops everything held in memory and lands on the sign-in page.
	initUserMenu(user, () => location.reload());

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

	const render = (focusMain: boolean) => {
		let moveFocus = focusMain;
		const route = parseRoute();

		if (route.name === "home" && catalog) {
			const first = sidebar.firstReport();
			location.replace(first ? `#/reports/${encodeURIComponent(first.id)}` : "#/history");
			return;
		}

		reportSection.hidden = route.name === "retrieve" || route.name === "history";
		retrieveSection.hidden = route.name !== "retrieve";
		// History is shown for "All reports" and beneath an available report (that report's runs only).
		let showHistory = false;
		let title = APP_NAME;

		if (route.name === "retrieve") {
			sidebar.setActive("retrieve");
			title = `Retrieve a report · ${APP_NAME}`;
			if (route.fileId) retrieve.lookup(route.fileId);
		} else if (route.name === "history") {
			sidebar.setActive("history");
			title = `All reports · ${APP_NAME}`;
			history.setScope(null);
			showHistory = true;
		} else if (!catalog) {
			sidebar.setActive(route.name === "roadmap" ? "roadmap" : null);
			reportSection.replaceChildren(catalogError ? placeholder("error", catalogError) : placeholder("loading"));
			reportSection.setAttribute("aria-busy", String(!catalogError));
		} else if (route.name === "roadmap") {
			reportSection.removeAttribute("aria-busy");
			sidebar.setActive("roadmap");
			roadmap ??= createRoadmap(catalog, [...guide.gaps.values()], guide);
			if (reportSection.firstChild !== roadmap.el) reportSection.replaceChildren(roadmap.el);
			reportSection.setAttribute("aria-label", "Build roadmap");
			title = `Build roadmap · ${APP_NAME}`;
			if (route.gapId && roadmap.reveal(route.gapId)) moveFocus = false;
		} else if (route.name === "report") {
			reportSection.setAttribute("aria-label", "Report");
			reportSection.removeAttribute("aria-busy");
			const def = definitions.get(route.id);
			sidebar.setActive(def ? def.id : null);
			if (!def) {
				reportSection.replaceChildren(placeholder("missing"));
			} else {
				let view = views.get(def.id);
				if (!view) {
					view = createReportView(def, { guide, onGenerated: (report) => history.invalidate(report.file_id) });
					views.set(def.id, view);
				}
				if (reportSection.firstChild !== view) reportSection.replaceChildren(view);
				title = `${def.title} · ${APP_NAME}`;
				if (isAvailable(def)) {
					history.setScope(def);
					showHistory = true;
				}
			}
		}

		historySection.hidden = !showHistory;
		document.title = title;
		if (moveFocus) {
			window.scrollTo(0, 0);
			if (route.name === "retrieve" && !route.fileId) retrieve.focus();
			else focusElement(main);
		}
	};

	async function loadCatalog(): Promise<void> {
		catalog = null;
		catalogError = null;
		sidebar.setLoading();
		render(false);
		try {
			const { reports, gaps } = await getReports();
			catalog = reports;
			definitions.clear();
			for (const r of reports) definitions.set(r.id, r);
			guide.gaps.clear();
			for (const g of gaps) guide.gaps.set(g.id, g);
			views.clear();
			roadmap = null;
			sidebar.setReports(reports);
			history.setReports(reports);
		} catch (err) {
			catalogError = err instanceof ApiError ? err.message : "An unexpected error occurred.";
			sidebar.setError(catalogError, () => void loadCatalog());
		}
		render(false);
	}

	window.addEventListener("hashchange", () => render(true));
	void loadCatalog();
}

/** Checks the session, then shows either the sign-in page or the application. */
async function boot(): Promise<void> {
	const splash = byId("boot");
	const app = byId("app");
	let appStarted = false;

	const signIn = initSignIn((user) => {
		// Signing in again after an expired session: reload for a clean state. The hash is kept,
		// so the user lands back on the page they were on.
		if (appStarted) {
			location.reload();
			return;
		}
		signIn.hide();
		app.hidden = false;
		appStarted = true;
		startApp(user);
	});

	// Any 401 from any call returns to the sign-in page.
	onUnauthorized(() => {
		if (app.hidden) return;
		app.hidden = true;
		signIn.show({ notice: "Your session has expired. Sign in again to continue." });
	});

	let user: User | null = null;
	let error: string | undefined;
	try {
		user = await getSession();
	} catch (err) {
		error = err instanceof ApiError ? err.message : "Reports Center could not be reached.";
	}

	splash.hidden = true;
	if (user) {
		app.hidden = false;
		appStarted = true;
		startApp(user);
	} else {
		signIn.show({ error });
	}
}

void boot();
