import { ApiError, getFileInfo, type ReportDefinition } from "../lib/api";
import { byId, focusElement, h, icon } from "../lib/dom";
import { createResultCard } from "./result-card";

export interface RetrieveController {
	/** Fills the field and looks the ID up (used by #/retrieve/<fileId> links). */
	lookup(fileId: string): void;
	focus(): void;
}

/** Accepts a bare File ID or a pasted download link (…/files/<id>?format=pdf). */
function extractFileId(input: string): string {
	const text = input.trim();
	const fromUrl = /\/files\/([^/?#\s]+)/.exec(text);
	return fromUrl ? decodeURIComponent(fromUrl[1]) : text;
}

export function initRetrieve(getDefinition: (id: string) => ReportDefinition | undefined): RetrieveController {
	const form = byId<HTMLFormElement>("retrieve-form");
	const input = byId<HTMLInputElement>("retrieve-input");
	const error = byId("retrieve-error");
	const submit = byId<HTMLButtonElement>("retrieve-submit");
	const result = byId("retrieve-result");
	let requestSeq = 0;
	let shownId = "";

	const message = (kind: "error" | "empty", title: string, text: string) =>
		h(
			"div",
			{ class: `card empty empty--${kind}`, role: kind === "error" ? "alert" : null },
			h("span", { class: "empty__icon" }, icon(kind === "error" ? "alert" : "search", 22)),
			h("h2", { class: "empty__title" }, title),
			h("p", { class: "empty__text" }, text),
		);

	const setFieldError = (text: string) => {
		error.textContent = text;
		error.hidden = !text;
		if (text) input.setAttribute("aria-invalid", "true");
		else input.removeAttribute("aria-invalid");
	};

	const run = async (raw: string) => {
		const fileId = extractFileId(raw);
		if (!fileId) {
			setFieldError("Enter a File ID.");
			focusElement(input, true);
			return;
		}
		setFieldError("");
		input.value = fileId;

		const seq = ++requestSeq;
		submit.classList.add("is-loading");
		submit.setAttribute("aria-disabled", "true");
		result.setAttribute("aria-busy", "true");
		try {
			const report = await getFileInfo(fileId);
			if (seq !== requestSeq) return;
			shownId = fileId;
			result.replaceChildren(
				createResultCard(report, { variant: "retrieved", definition: getDefinition(report.report.id), previewOpen: false }),
			);
		} catch (err) {
			if (seq !== requestSeq) return;
			shownId = "";
			if (err instanceof ApiError && err.status === 404) {
				result.replaceChildren(
					message(
						"error",
						"No report found for that File ID",
						`Nothing matches “${fileId}”. Check that the whole ID was copied, with no extra characters, and try again.`,
					),
				);
			} else {
				const text = err instanceof ApiError ? err.message : "Something went wrong while looking up the File ID.";
				result.replaceChildren(message("error", "The lookup could not be completed", text));
			}
		} finally {
			if (seq === requestSeq) {
				submit.classList.remove("is-loading");
				submit.removeAttribute("aria-disabled");
				result.removeAttribute("aria-busy");
			}
		}
	};

	form.addEventListener("submit", (event) => {
		event.preventDefault();
		if (submit.getAttribute("aria-disabled") === "true") return;
		void run(input.value);
	});
	input.addEventListener("input", () => setFieldError(""));

	return {
		lookup(fileId) {
			if (fileId === shownId) return;
			void run(fileId);
		},
		focus() {
			focusElement(input);
		},
	};
}
