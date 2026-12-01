import { t } from "src/i18n";
import type { FileOpeningSettings, OpenLocation } from "../../types/fileOpening";

// Shared by the Template/Capture builders and the macro "Open file" step, so the
// two places that set where a file opens offer the same choices under the same names.

export const openLocationOptions: { value: OpenLocation; label: string }[] = [
	{ value: "reuse", get label() { return t("Reuse current tab"); } },
	{ value: "tab", get label() { return t("New tab"); } },
	{ value: "split", get label() { return t("Split pane"); } },
	{ value: "window", get label() { return t("New window"); } },
	{ value: "left-sidebar", get label() { return t("Left sidebar"); } },
	{ value: "right-sidebar", get label() { return t("Right sidebar"); } },
];

export const splitDirectionOptions: {
	value: FileOpeningSettings["direction"];
	label: string;
}[] = [
	{ value: "vertical", get label() { return t("Split right"); } },
	{ value: "horizontal", get label() { return t("Split down"); } },
];
